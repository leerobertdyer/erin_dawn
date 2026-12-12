import { IoLogoInstagram } from "react-icons/io";
import { HiOutlineShoppingCart } from "react-icons/hi2";
import { Link, useLocation } from "react-router-dom";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import { useUserContext } from "../../Context/UserContext";

export default function Nav() {
  const { cartProducts } = useProductManagementContext();
  const { user } = useUserContext();
  const location = useLocation();
  const path = location.pathname;

  const linkClass = (to: string) =>
    `min-h-11 flex items-center px-1 text-sm sm:text-base tracking-wide ${
      path === to ? "underline underline-offset-4" : ""
    }`;

  return (
    <header className="w-full bg-white border-b-4 border-black px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
      <Link to="/" className="min-w-0">
        <span className="font-retro block text-lg sm:text-3xl leading-tight truncate">
          ERIn DaWn cAmPbELl
        </span>
        <span className="hidden sm:block text-xs text-gray-400">
          Handmade Clothing & Upcycled Vintage
        </span>
      </Link>

      <nav className="flex items-center gap-1 sm:gap-3 shrink-0">
        <Link to="/" className={linkClass("/")}>
          Shop
        </Link>
        <Link to="/about" className={linkClass("/about")}>
          About
        </Link>
        {user && (
          <Link to="/admin" className={linkClass("/admin")}>
            Admin
          </Link>
        )}
        <a
          href="https://www.instagram.com/erindawn_campbell"
          target="_blank"
          rel="noreferrer"
          aria-label="Instagram"
          className="min-h-11 min-w-11 flex items-center justify-center"
        >
          <IoLogoInstagram size={26} />
        </a>
        <Link
          to="/cart"
          aria-label="Cart"
          className="relative min-h-11 min-w-11 flex items-center justify-center"
        >
          <HiOutlineShoppingCart size={26} />
          {cartProducts.length > 0 && (
            <span className="absolute top-0 right-0 text-white bg-black rounded-full w-5 h-5 text-xs flex justify-center items-center">
              {cartProducts.length}
            </span>
          )}
        </Link>
      </nav>
    </header>
  );
}
