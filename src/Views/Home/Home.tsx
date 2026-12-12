import Hero from "../../Components/Hero/Hero";
import Shop from "../Shop/Shop";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import { useEffect } from "react";

export function Home({
  mainAppScrollRef,
}: {
  mainAppScrollRef: React.RefObject<HTMLDivElement>;
}) {
  const { setIsEditing } = useProductManagementContext();
  useEffect(() => {
    setIsEditing(false);
  }, [setIsEditing]);

  return (
    <>
      <Hero />
      <Shop mainAppScrollRef={mainAppScrollRef} />
    </>
  );
}
