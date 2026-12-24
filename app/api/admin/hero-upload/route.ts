
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import cloudinary from "@/lib/cloudinary";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export async function POST(request: NextRequest) {
  try {
    // 1. Check admin authentication
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    // 2. Get uploaded image
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "Please select an image." },
        { status: 400 }
      );
    }

    // 3. Validate image type
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          message: "Only JPG, JPEG, PNG and WebP images are allowed.",
        },
        { status: 400 }
      );
    }

    // 4. Validate image size
    if (file.size === 0) {
      return NextResponse.json(
        { success: false, message: "Image file is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { success: false, message: "Image size must be below 5 MB." },
        { status: 400 }
      );
    }

    // 5. Convert image to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 6. Upload image to Cloudinary
    const result = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "alfamart/homepage/hero",
          resource_type: "image",
          timeout: 120000,
        },
        (error, uploadedResult) => {
          if (error) {
            reject(error);
            return;
          }

          if (!uploadedResult) {
            reject(new Error("Cloudinary returned an empty response."));
            return;
          }

          resolve(uploadedResult);
        }
      );

      uploadStream.on("error", reject);
      uploadStream.end(buffer);
    });

    // 7. Return uploaded image details
    return NextResponse.json(
      {
        success: true,
        message: "Hero image uploaded successfully.",
        image: {
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          width: result.width,
          height: result.height,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Hero image upload error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Hero image upload failed.",
      },
      { status: 500 }
    );
  }
}
