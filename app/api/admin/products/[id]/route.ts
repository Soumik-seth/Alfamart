
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

type Context = {
  params: Promise<{ id: string }>;
};

async function checkAdmin() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      response: NextResponse.json(
        { message: "Please login first." },
        { status: 401 }
      ),
    };
  }

  if (user.role !== "ADMIN") {
    return {
      response: NextResponse.json(
        { message: "Admin access required." },
        { status: 403 }
      ),
    };
  }

  return { user };
}

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// GET: Fetch Single Product for Editing
export async function GET(
  request: NextRequest,
  context: Context
) {
  try {
    const auth = await checkAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: {
          orderBy: {
            sortOrder: "asc",
          },
        },
        documents: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("GET single product error:", error);

    return NextResponse.json(
      { message: "Failed to fetch product." },
      { status: 500 }
    );
  }
}

// PATCH: Update Product
export async function PATCH(
  request: NextRequest,
  context: Context
) {
  try {
    const auth = await checkAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const body = await request.json();

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    const updateData: any = {};

    // Product Name
    if (body.name !== undefined) {
      const name = String(body.name).trim();

      if (!name) {
        return NextResponse.json(
          { message: "Product name is required." },
          { status: 400 }
        );
      }

      updateData.name = name;

      if (body.slug === undefined) {
        updateData.slug = createSlug(name);
      }
    }

    // Slug
    if (body.slug !== undefined || updateData.slug !== undefined) {
      const slug = createSlug(
        String(body.slug ?? updateData.slug)
      );

      if (!slug) {
        return NextResponse.json(
          { message: "Valid product slug is required." },
          { status: 400 }
        );
      }

      const slugExists = await prisma.product.findFirst({
        where: {
          slug,
          NOT: { id },
        },
      });

      if (slugExists) {
        return NextResponse.json(
          { message: "This product slug already exists." },
          { status: 409 }
        );
      }

      updateData.slug = slug;
    }

    // SKU
    if (body.sku !== undefined) {
      const sku = String(body.sku).trim();

      if (!sku) {
        return NextResponse.json(
          { message: "Product SKU is required." },
          { status: 400 }
        );
      }

      const skuExists = await prisma.product.findFirst({
        where: {
          sku,
          NOT: { id },
        },
      });

      if (skuExists) {
        return NextResponse.json(
          { message: "This SKU already exists." },
          { status: 409 }
        );
      }

      updateData.sku = sku;
    }

    // Descriptions
    if (body.description !== undefined) {
      updateData.description = body.description;
    }

    if (body.shortDescription !== undefined) {
      updateData.shortDescription = body.shortDescription;
    }

    // Price
    if (body.price !== undefined) {
      const price = Number(body.price);

      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json(
          { message: "Invalid product price." },
          { status: 400 }
        );
      }

      updateData.price = price;
    }

    if (body.originalPrice !== undefined) {
      if (
        body.originalPrice === null ||
        body.originalPrice === ""
      ) {
        updateData.originalPrice = null;
      } else {
        const originalPrice = Number(body.originalPrice);

        if (
          !Number.isFinite(originalPrice) ||
          originalPrice < 0
        ) {
          return NextResponse.json(
            { message: "Invalid original price." },
            { status: 400 }
          );
        }

        updateData.originalPrice = originalPrice;
      }
    }

    // Stock
    if (body.stock !== undefined) {
      const stock = Number(body.stock);

      if (!Number.isInteger(stock) || stock < 0) {
        return NextResponse.json(
          { message: "Invalid stock quantity." },
          { status: 400 }
        );
      }

      updateData.stock = stock;
    }

    // Category
    if (body.categoryId !== undefined) {
      const categoryId = String(body.categoryId);

      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category || !category.isActive) {
        return NextResponse.json(
          { message: "Please select a valid active category." },
          { status: 400 }
        );
      }

      updateData.categoryId = categoryId;
    }

    // Weight
    if (body.weight !== undefined) {
      updateData.weight = body.weight;
    }

    // Weight Unit - Flexible Validation
    if (body.weightUnit !== undefined) {
      const weightUnit = String(body.weightUnit).trim();

      if (!weightUnit) {
        return NextResponse.json(
          { message: "Weight unit is required." },
          { status: 400 }
        );
      }

      // Allow common weight, volume and packaging units.
      const normalizedUnit = weightUnit.toLowerCase();

      const allowedUnits = [
        "g",
        "gm",
        "gram",
        "grams",
        "kg",
        "kgs",
        "ml",
        "l",
        "ltr",
        "liter",
        "litre",
        "piece",
        "pieces",
        "pcs",
        "pack",
        "packet",
        "packets",
        "box",
        "bottle",
        "jar",
        "unit",
      ];

      if (!allowedUnits.includes(normalizedUnit)) {
        return NextResponse.json(
          {
            message: `Invalid weight unit: ${weightUnit}`,
          },
          { status: 400 }
        );
      }

      updateData.weightUnit = weightUnit;
    }

    // Active / Featured
    if (body.isActive !== undefined) {
      updateData.isActive = Boolean(body.isActive);
    }

    if (body.isFeatured !== undefined) {
      updateData.isFeatured = Boolean(body.isFeatured);
    }

    // Product Images
    if (body.images !== undefined) {
      if (!Array.isArray(body.images)) {
        return NextResponse.json(
          { message: "Invalid product images." },
          { status: 400 }
        );
      }

      updateData.images = {
        deleteMany: {},
        create: body.images.map((image: any, index: number) => ({
          imageUrl: image.url,
          publicId: image.publicId,
          sortOrder: index,
        })),
      };
    }

    // Product Documents
    if (body.documents !== undefined) {
      if (!Array.isArray(body.documents)) {
        return NextResponse.json(
          { message: "Invalid product documents." },
          { status: 400 }
        );
      }

      updateData.documents = {
        deleteMany: {},
        create: body.documents.map((document: any) => ({
          fileUrl: document.url,
          publicId: document.publicId,
          fileName: document.fileName,
          fileType: document.fileType,
        })),
      };
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        images: {
          orderBy: {
            sortOrder: "asc",
          },
        },
        documents: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Product updated successfully.",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("PATCH product error:", error);

    return NextResponse.json(
      { message: "Failed to update product." },
      { status: 500 }
    );
  }
}

// DELETE: Soft Delete Product
export async function DELETE(
  request: NextRequest,
  context: Context
) {
  try {
    const auth = await checkAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    await prisma.product.update({
      where: { id },
      data: {
        isActive: false,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Product removed successfully.",
    });
  } catch (error) {
    console.error("DELETE product error:", error);

    return NextResponse.json(
      { message: "Failed to delete product." },
      { status: 500 }
    );
  }
}
