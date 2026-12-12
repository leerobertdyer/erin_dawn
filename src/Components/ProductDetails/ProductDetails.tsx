import { useLocation, useNavigate } from "react-router-dom";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import { IProductInfo } from "../../Interfaces/IProduct";
import {
  KEEPING_IT_CLEAN,
  KEEPING_IT_CLEAN_DETAILS,
} from "../../util/constants";
import Carousel from "../Carousel/Carousel";
import { useEffect } from "react";
import { viewItem_GA, addToCart_GA } from "../../util/analytics";

interface IProductDetails {
  product: IProductInfo;
  handleCloseProductDetails: () => void;
  handleAddToCart: (product: IProductInfo) => void;
}

export default function ProductDetails({
  product,
  handleCloseProductDetails,
  handleAddToCart,
}: IProductDetails) {
  const location = useLocation();
  const navigate = useNavigate();
  const { cartProducts, setCartProducts } = useProductManagementContext();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    params.set("id", product.id);
    const newUrl = `${location.pathname}?${params.toString()}`;
    navigate(newUrl);
  }, [location.pathname, location.search, product.id, navigate]);

  useEffect(() => {
    viewItem_GA({ id: product.id, title: product.title, price: product.price });
  }, [product.id, product.title, product.price]);

  function handleAddToCartAndNavigate(product: IProductInfo) {
    setCartProducts([...cartProducts, product]);
    addToCart_GA({ id: product.id, title: product.title, price: product.price });
    handleAddToCart(product);
    navigate('/', { replace: true });
  }

  return (
    <div className="w-full m-auto pb-8">
      <div className="w-full p-2 gap-4 sticky top-0 bg-white z-40 flex justify-center items-center border-b-2 border-black">
        <button
          onClick={handleCloseProductDetails}
          className="p-2 hover:bg-edcPurple-20 bg-edcPurple-60 rounded-md text-white w-32 min-h-11 flex justify-center items-center">
          Go Back
        </button>
        <button
          onClick={() => handleAddToCartAndNavigate(product)}
          className="p-2 hover:bg-white bg-edcYellow-60 rounded-md w-32 min-h-11 text-edcPurple-80 border-2 border-edcPurple-60 flex justify-center items-center">
          Add to Cart
        </button>
      </div>

      <div className="flex flex-col justify-start items-center lg:flex-row lg:justify-evenly lg:items-start gap-4 px-4 mt-4">
        <div className="w-full sm:w-[80%] lg:w-1/2 max-w-[650px]">
          <Carousel product={product} priority />
        </div>
        <div className="w-full lg:w-1/2 flex flex-col justify-between h-full border-2 border-black items-center rounded-md overflow-hidden bg-white">
          <h1 className="text-3xl p-2 w-full text-black text-center border-b-2 border-black font-semibold">
            "{product.title}"
          </h1>
          <p className="text-xl p-4 w-full text-center">
            ${product.price}
            <span className="text-xs">.00</span>
          </p>
          {product.category && (
            <span className="bg-edcPurple-60 text-white px-3 py-1 rounded-full text-sm mb-2">
              {product.category.toLowerCase().includes("vintage")
                ? "Upcycled"
                : product.category.toLowerCase().includes("handmade")
                  ? "Handmade"
                  : product.category}
            </span>
          )}
          <p className="text-lg p-6 w-full whitespace-pre-line max-h-[550px] overflow-y-auto text-center">
            {product.description}
          </p>
          {product.size && (
            <div className="text-lg px-2 my-2 w-full text-center">
              Size:
              <div className="bg-gray-300 px-2 rounded-md my-2 w-fit m-auto">
                {product.size.toUpperCase()}
              </div>
            </div>
          )}
          <div className="text-lg px-2 my-2 w-full text-center">
            Dimensions:
            <div className="bg-gray-300 px-2 rounded-md my-2 w-fit m-auto">
              {product.dimensions}
            </div>
          </div>
          <div className="mb-4 p-2 w-fit m-auto">
            <p className="text-lg p-2 w-full text-center">{KEEPING_IT_CLEAN}</p>
            <p className="text-lg w-full text-center bg-gray-300 p-2 rounded-md mb-2">
              {KEEPING_IT_CLEAN_DETAILS}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
