import { useEffect, useState } from "react";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import { IProductInfo } from "../../Interfaces/IProduct";
import SpinningCard from "../SpinningCard/SpinningCard";

interface ICarouselParams {
  product: IProductInfo;
  height?: string;
  width?: string;
  priority?: boolean;
  onClick?: (product: IProductInfo) => void;
}

export default function Carousel({
  product,
  height,
  width,
  priority = false,
  onClick,
}: ICarouselParams) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  // Warm the cache for the next two photos so advancing is instant.
  useEffect(() => {
    if (product.photos.length < 2) return;
    for (const offset of [1, 2]) {
      const next =
        product.photos[(currentPhotoIndex + offset) % product.photos.length];
      if (next) new Image().src = next.url;
    }
  }, [currentPhotoIndex, product.photos]);

  function handleClick(direction: "left" | "right", e: React.MouseEvent) {
    e.stopPropagation();
    if (direction === "left")
      setCurrentPhotoIndex((prev) => {
        return prev - 1 >= 0 ? prev - 1 : product.photos.length - 1;
      });
    else
      setCurrentPhotoIndex((prev) => {
        return prev + 1 < product.photos.length ? prev + 1 : 0;
      });
  }

  return (
    <div
      className={`flex flex-col justify-center items-center gap-4 relative select-none w-full hover:cursor-pointer `}
      onClick={() => onClick?.(product)}
    >
      {/* Product image carousel */}
      {product.photos.length > 0 && (
        <div
          className={`${height ?? "aspect-[3/4]"} ${
            width ?? "w-full"
          } rounded-md overflow-hidden border-2 border-black relative`}
        >
          {product.hidden && (
            <div className="absolute inset-0 bg-black bg-opacity-50 z-10 flex justify-center items-center text-white text-2xl">
              Hidden
            </div>
          )}
          <SpinningCard
            photo={product.photos[currentPhotoIndex]}
            priority={priority}
          />

          {/* Arrows and count stay inside the photo frame */}
          {product.photos.length > 1 && (
            <>
              <div className="px-2 py-1 bg-black bg-opacity-45 rounded-md text-white absolute top-2 left-1/2 -translate-x-1/2 z-20 text-xs pointer-events-none">
                {currentPhotoIndex + 1} / {product.photos.length}
              </div>
              <span
                onClick={(e) => handleClick("left", e)}
                className="absolute top-2 left-2 z-20 w-11 h-11 flex items-center justify-center text-white bg-black bg-opacity-35 rounded-md cursor-pointer"
              >
                <IoIosArrowBack size={28} />
              </span>
              <span
                onClick={(e) => handleClick("right", e)}
                className="absolute top-2 right-2 z-20 w-11 h-11 flex items-center justify-center text-white bg-black bg-opacity-35 rounded-md cursor-pointer"
              >
                <IoIosArrowForward size={28} />
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
