
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import cloudinary from "@/lib/cloudinary";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET CATEGORY BY ID
export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireAdmin();

    const { id } = await params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        products: {
          include: {
            images: {
              orderBy: { sortOrder: "asc" },
            },
          },
        },
      },
    });

    if (!category) {
      return NextResponse.json(
        { message: "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error("GET CATEGORY ERROR:", error);

    return NextResponse.json(
      { message: "Failed to fetch category" },
      { status: 500 }
    );
  }
}

// UPDATE CATEGORY
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireAdmin();

    const { id } = await params;
    const body = await request.json();

    const existingCategory = await prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return NextResponse.json(
        { message: "Category not found" },
        { status: 404 }
      );
    }

    const {
      name,
      slug,
      description,
      imageUrl,
      isActive,
      showOnHomepage,
      sortOrder,
    } = body;

    // Check duplicate name
    if (name !== undefined) {
      const duplicateName = await prisma.category.findFirst({
        where: {
          name: {
            equals: String(name).trim(),
            mode: "insensitive",
          },
          NOT: { id },
        },
      });

      if (duplicateName) {
        return NextResponse.json(
          { message: "Category name already exists" },
          { status: 409 }
        );
      }
    }

    // Check duplicate slug
    if (slug !== undefined) {
      const duplicateSlug = await prisma.category.findFirst({
        where: {
          slug: String(slug).trim(),
          NOT: { id },
        },
      });

      if (duplicateSlug) {
        return NextResponse.json(
          { message: "Category slug already exists" },
          { status: 409 }
        );
      }
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        ...(name !== undefined && {
          name: String(name).trim(),
        }),
        ...(slug !== undefined && {
          slug: String(slug).trim(),
        }),
        ...(description !== undefined && {
          description: description || null,
        }),
        ...(imageUrl !== undefined && {
          imageUrl: imageUrl || null,
        }),
        ...(isActive !== undefined && {
          isActive: Boolean(isActive),
        }),
        ...(showOnHomepage !== undefined && {
          showOnHomepage: Boolean(showOnHomepage),
        }),
        ...(sortOrder !== undefined && {
          sortOrder: Number(sortOrder),
        }),
      },
    });

    return NextResponse.json({
      message: "Category updated successfully",
      category: updatedCategory,
    });
  } catch (error) {
    console.error("UPDATE CATEGORY ERROR:", error);

    return NextResponse.json(
      { message: "Failed to update category" },
      { status: 500 }
    );
  }
}

// PERMANENT DELETE CATEGORY AND ITS PRODUCTS
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    await requireAdmin();

    const { id } = await params;

    // STEP 1: Database transaction and validation
    const result = await prisma.$transaction(async (tx) => {
      const category = await tx.category.findUnique({
        where: { id },
        include: {
          products: {
            select: {
              id: true,
              images: {
                select: {
                  publicId: true,
                },
              },
              documents: {
                select: {
                  publicId: true,
                },
              },
            },
          },
        },
      });

      if (!category) {
        return {
          success: false as const,
          status: 404,
          message: "Category not found",
        };
      }

      const productIds = category.products.map(
        (product) => product.id
      );

      // STEP 2: Block active orders
      const activeOrderItem = await tx.orderItem.findFirst({
        where: {
          productId: {
            in: productIds,
          },
          order: {
            status: {
              in: ["PENDING", "ACCEPTED", "SHIPPED"],
            },
          },
        },
        select: {
          id: true,
        },
      });

      if (activeOrderItem) {
        return {
          success: false as const,
          status: 409,
          code: "ORDER_EXISTS",
          message:
            "Cannot delete this category. Some products have pending, accepted, or shipped orders.",
        };
      }

      // STEP 3: Block products used in Gift Hampers
      const hamperItem = await tx.giftHamperItem.findFirst({
        where: {
          productId: {
            in: productIds,
          },
        },
        select: {
          id: true,
        },
      });

      if (hamperItem) {
        return {
          success: false as const,
          status: 409,
          code: "HAMPER_EXISTS",
          message:
            "Cannot delete this category. Remove its products from Gift Hamper first.",
        };
      }

      // STEP 4: Collect Cloudinary public IDs
      const assets = category.products.flatMap((product) => [
        ...product.images
          .filter((image) => image.publicId)
          .map((image) => ({
            publicId: image.publicId,
            resourceType: "image" as const,
          })),

        ...product.documents
          .filter((document) => document.publicId)
          .map((document) => ({
            publicId: document.publicId,
            resourceType: "raw" as const,
          })),
      ]);

      // STEP 5: Permanently delete products
      // OrderItem.productId becomes NULL due to SetNull.
      // Order snapshot data remains preserved.
      await tx.product.deleteMany({
        where: {
          categoryId: id,
        },
      });

      // STEP 6: Permanently delete category
      await tx.category.delete({
        where: { id },
      });

      return {
        success: true as const,
        status: 200,
        message:
          "Category and all its products permanently deleted successfully.",
        assets,
      };
    });

    // Handle validation failures
    if (!result.success) {
      return NextResponse.json(
        {
          message: result.message,
          code: "code" in result ? result.code : undefined,
        },
        { status: result.status }
      );
    }

    // STEP 7: Clean up Cloudinary assets
    const cleanupResults = await Promise.allSettled(
      result.assets.map(async (asset) => {
        const firstType = asset.resourceType;
        const secondType =
          firstType === "image" ? "raw" : "image";

        const firstResult = await cloudinary.uploader.destroy(
          asset.publicId,
          {
            resource_type: firstType,
            invalidate: true,
          }
        );

        if (
          firstResult.result === "ok" ||
          firstResult.result === "not found"
        ) {
          return;
        }

        // Try alternate resource type
        const secondResult = await cloudinary.uploader.destroy(
          asset.publicId,
          {
            resource_type: secondType,
            invalidate: true,
          }
        );

        if (
          secondResult.result !== "ok" &&
          secondResult.result !== "not found"
        ) {
          throw new Error(
            `Cloudinary deletion failed: ${asset.publicId}`
          );
        }
      })
    );

    const failedCleanupCount = cleanupResults.filter(
      (item) => item.status === "rejected"
    ).length;

    return NextResponse.json({
      message: result.message,
      cloudinaryCleanup:
        failedCleanupCount === 0
          ? "All product images and documents cleaned up."
          : `${failedCleanupCount} Cloudinary files could not be deleted. Manual cleanup required.`,
      failedCleanupCount,
    });
  } catch (error) {
    console.error("DELETE CATEGORY ERROR:", error);

    return NextResponse.json(
      { message: "Failed to delete category" },
      { status: 500 }
    );
  }
}
