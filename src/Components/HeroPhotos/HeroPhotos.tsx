import Frame from "../Frame/Frame";
import AdminButtons from "../Buttons/AdminButtons";
import { useState } from "react";
import { useUserContext } from "../../Context/UserContext";
import EditHeroForm from "../Forms/EditHeroForm";
import { IHero } from "../../Interfaces/IHero";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import SpinningCard from "../SpinningCard/SpinningCard";

export default function HeroPhotos() {
  const { user } = useUserContext();
  const { heroPhotos } = useProductManagementContext();
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [heroToEdit, setHeroToEdit] = useState<IHero | null>(null);

  const hero = heroPhotos[0];

  function handlePhotoEditClick(hero: IHero) {
    setIsEditing(true);
    setHeroToEdit(hero);
  }

  if (!hero) return null;

  return (
    <>
      {isEditing && heroToEdit && (
        <EditHeroForm
          heroToEdit={heroToEdit}
          onClose={() => setIsEditing(false)}
        />
      )}
      <div className="w-full flex justify-center items-center px-4">
        <div className="w-full max-w-md aspect-[3/4]">
          <Frame>
            <SpinningCard photo={hero} priority />
            {user && (
              <AdminButtons
                handleEdit={() => handlePhotoEditClick(hero)}
              />
            )}
          </Frame>
        </div>
      </div>
    </>
  );
}
