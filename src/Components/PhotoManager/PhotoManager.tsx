import { IProductInfo } from "../../Interfaces/IProduct";
import AppButton from "../Buttons/AppButton";
import { IoTrashOutline } from "react-icons/io5";
import { useProductManagementContext } from "../../Context/ProductMgmtContext";
import { useState, useRef, useEffect } from "react";
import WarningDialogue from "../WarningDialogue/WarningDialogue";
import { editProductDoc } from "../../firebase/editDoc";
import { IGeneralPhoto } from "../../Interfaces/IPhotos";
import getProductPhotosToUpload from "../../util/getProductPhotosToUpload";
import { NEW_PRODUCT_DEFAULT_HEIGHT, NEW_PRODUCT_DEFAULT_WIDTH } from "../../util/constants";
import { IoIosCamera } from "react-icons/io";
import LoadingBar from "../LoadingBar/LoadingBar";

interface IPhotoManager {
    product: IProductInfo;
    handleBack: () => void;
    onSave: (photos: IGeneralPhoto[]) => void
}

export default function PhotoManager({ product, handleBack, onSave }: IPhotoManager) {
    const { allProducts, setAllProducts } = useProductManagementContext();
    const [isDeleting, setIsDeleting] = useState(false);
    const [currentPhoto, setCurrentPhoto] = useState<IGeneralPhoto | null>(null);
    const [files, setFiles] = useState<File[] | null | undefined>();
    const [background, setBackground] = useState<string>("");
    const [percent, setPercent] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [draggedPhoto, setDraggedPhoto] = useState<IGeneralPhoto | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const [isUpdatedPhotoState, setIsUpdatedPhotoState] = useState(false);
    const [touchStartY, setTouchStartY] = useState<number | null>(null);
    const [touchedPhotoId, setTouchedPhotoId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const dropZoneRef = useRef<HTMLDivElement>(null);

    // Track current state of photos including deletions and reordering
    const [currentPhotos, setCurrentPhotos] = useState<IGeneralPhoto[]>(product.photos);

    useEffect(() => {
        // Update currentPhotos when product.photos changes
        setCurrentPhotos(product.photos);
    }, [product.photos]);

    useEffect(() => {
        if (!isUpdatedPhotoState) {
            setCurrentPhotos(product.photos);
        }
    }, [product.photos, isUpdatedPhotoState]);

    const { handleDeletePhoto } = useProductManagementContext();

    function onProgress(progress: number) {
        setPercent(progress);
    }

    // Helper function to normalize photo orders
    function normalizePhotoOrders(photos: IGeneralPhoto[]): IGeneralPhoto[] {
        return photos
            .sort((a, b) => (a.order || 0) - (b.order || 0))
            .map((photo, index) => ({
                ...photo,
                order: index + 1
            }));
    }

    const stopDefaultPropagation = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    }

    const handleFileDragIn = (e: React.DragEvent<HTMLDivElement>) => {
        stopDefaultPropagation(e);
        setIsDragging(true);
    };

    const handleFileDragOut = (e: React.DragEvent<HTMLDivElement>) => {
        stopDefaultPropagation(e);
        setIsDragging(false);
        setDragOverIndex(null);
    };

    const handlePhotoDragStart = (e: React.DragEvent<HTMLDivElement>, photo: IGeneralPhoto) => {
        e.stopPropagation();
        setDraggedPhoto(photo);
        // Store the dragged photo's ID in the dataTransfer
        e.dataTransfer.setData('text/plain', photo.id);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handlePhotoDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
        e.stopPropagation();
        setDragOverIndex(null);
        setDraggedPhoto(null);
    };

    const handlePhotoDragOver = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        stopDefaultPropagation(e);
        
        // Only update if we're dragging over a new target
        if (dragOverIndex !== index) {
            setDragOverIndex(index);
        }
    };

    const handlePhotoDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        stopDefaultPropagation(e);
        setDragOverIndex(null);
    };

    const handlePhotoDrop = (e: React.DragEvent<HTMLDivElement>, targetIndex: number) => {
        stopDefaultPropagation(e);
        
        const draggedPhotoId = e.dataTransfer.getData('text/plain');
        if (!draggedPhotoId) return;

        reorderPhotos(draggedPhotoId, targetIndex);
    };
    
    // Common function for both drag and touch reordering
    const reorderPhotos = (movedPhotoId: string, targetIndex: number) => {
        const draggedIndex = currentPhotos.findIndex(p => p.id === movedPhotoId);
        if (draggedIndex === -1 || draggedIndex === targetIndex) return;

        // Simple array manipulation
        const newPhotos = [...currentPhotos];
        const [photoToMove] = newPhotos.splice(draggedIndex, 1);
        newPhotos.splice(targetIndex, 0, photoToMove);

        // Update orders
        const photosWithNewOrder = newPhotos.map((photo, idx) => ({
            ...photo,
            order: idx + 1
        }));

        // Update local state immediately
        setCurrentPhotos(photosWithNewOrder);
        
        // Update parent state to ensure UI consistency
        setAllProducts(allProducts.map(p =>
            p.id === product.id
                ? { ...p, photos: photosWithNewOrder }
                : p
        ));

        // Reset drag states
        setDragOverIndex(null);
        setDraggedPhoto(null);
        setTouchedPhotoId(null);
        setIsUpdatedPhotoState(true);
    };

    const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
        stopDefaultPropagation(e);
        setIsDragging(false);

        const droppedFiles = Array.from(e.dataTransfer.files);
        if (droppedFiles.length > 0) {
            setFiles(droppedFiles);
            if (droppedFiles[0]) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setBackground(reader.result as string);
                };
                reader.readAsDataURL(droppedFiles[0]);
            }
        }
    };

    const handleFileSelect = () => {
        fileInputRef.current?.click();
    };

    async function handleSendPhotosToForm() {
        try {
            if (!files) return;
            
            const filesToUpload = await getProductPhotosToUpload(files, product.title, (product.photos[0]?.tags || ["edc", "inventory"]), NEW_PRODUCT_DEFAULT_WIDTH, NEW_PRODUCT_DEFAULT_HEIGHT, onProgress)

            // Sort current photos by order and ensure no gaps in order numbers
            const normalizedCurrentPhotos = normalizePhotoOrders(currentPhotos);

            // Add new photos with incremented orders
            const newPhotosWithOrder = filesToUpload.map((photo, idx) => ({
                ...photo,
                order: normalizedCurrentPhotos.length + idx + 1
            }));

            const prevPlusNewPhotos = [...normalizedCurrentPhotos, ...newPhotosWithOrder];

            // Update the database first
            await editProductDoc({
                ...product,
                photos: prevPlusNewPhotos
            });

            // Then update the UI state
            setAllProducts(allProducts.map(p =>
                p.id === product.id
                    ? { ...p, photos: prevPlusNewPhotos }
                    : p
            ));
            onSave(prevPlusNewPhotos);
            
            // Clean up state
            setFiles(undefined);
            setBackground("");
            setIsUpdatedPhotoState(false);
            setPercent(0);
        } catch (error) {
            console.error('Error uploading photos:', error);
            // You might want to add error UI feedback here
        }
    }

    // Touch event handlers for mobile devices
    const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>, photo: IGeneralPhoto) => {
        // Store the initial touch position
        const touch = e.touches[0];
        setTouchStartY(touch.clientY);
        setTouchedPhotoId(photo.id);
        setDraggedPhoto(photo);
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>, index: number) => {
        if (!touchedPhotoId || !touchStartY) return;
        
        // Prevent scrolling while dragging
        e.preventDefault();
        
        // Update the visual indicator for the current position
        setDragOverIndex(index);
    };

    const handleTouchEnd = (_: React.TouchEvent<HTMLDivElement>, targetIndex: number) => {
        // If we have a touched photo, complete the reordering
        if (touchedPhotoId) {
            reorderPhotos(touchedPhotoId, targetIndex);
        }
        
        // Reset touch states
        setTouchStartY(null);
        setTouchedPhotoId(null);
        setDragOverIndex(null);
    };

    async function handleSaveReorderedPhotos() {
        try {
            // Update the database
            await editProductDoc({
                ...product,
                photos: currentPhotos
            });

            // Update UI state
            setAllProducts(allProducts.map(p =>
                p.id === product.id
                    ? { ...p, photos: currentPhotos }
                    : p
            ));
            onSave(currentPhotos);
            setIsUpdatedPhotoState(false);
        } catch (error) {
            console.error('Error saving reordered photos:', error);
            // You might want to add error UI feedback here
        }
    }

    function onClickDelete(photo: IGeneralPhoto) {
        setCurrentPhoto(photo);
        setIsDeleting(true);
    }

    async function onFinalDelete(photo: IGeneralPhoto) {
        try {
            const updatedPhotos = currentPhotos
                .filter(p => p.id !== photo.id)
                .sort((a, b) => (a.order || 0) - (b.order || 0));

            // Update database with single call
            await editProductDoc({
                ...product,
                photos: updatedPhotos
            });

            // Update UI state
            setCurrentPhotos(updatedPhotos);
            setIsDeleting(false);
            if (photo.order === 1) {
                setAllProducts(allProducts.map(p => p.id === product.id ? { ...p, photos: p.photos.filter((ph: IGeneralPhoto) => ph.id !== photo.id) } : p))
                await Promise.all(product.photos.map(photo =>
                    handleDeletePhoto(product, photo)
                ));
            } else {
                setAllProducts(allProducts.map(p => p.id === product.id ? { ...p, photos: p.photos.filter((ph: IGeneralPhoto) => ph.id !== photo.id) } : p))
                handleDeletePhoto(product, photo);
            }
        } catch (error) {
            console.error(`Error during onFinalDelete in BatchEdit: ${error}`);
        }
    }

    if (isDeleting) return (
        <WarningDialogue
            onYes={() => onFinalDelete(currentPhoto!)}
            closeDialogue={() => setIsDeleting(false)}
            message={currentPhoto?.order === 1
                ? "This is the main photo deleting this will delete all photos in the series. Is that ok?"
                : "This will remove this photo from your series. Is that ok?"} />
    )

    return (
        <div className="fixed inset-0 z-[1000] overflow-auto bg-white flex flex-col items-center">
            {percent > 0 && <div className="w-full flex justify-center items-center absolute bottom-0">
                <LoadingBar progress={percent} />
            </div>}
            <div className="sticky top-0 w-full flex flex-wrap justify-center gap-2 bg-white py-3 px-3 border-b-2 border-black z-[50]">
                <AppButton color="gray" onClick={handleBack} className="w-40">Back</AppButton>
                {(files || isUpdatedPhotoState) && <AppButton
                    color="yellow"
                    className="w-40"
                    onClick={() => files ? handleSendPhotosToForm() : handleSaveReorderedPhotos()}>
                    {files ? 'Upload' : 'Save Changes'}
                </AppButton>}
            </div>

            <h2 className="text-2xl text-center mt-4 px-3">Photos for “{product.title}”</h2>
            <p className="text-sm text-center mt-1 mb-4 px-3">
                The Main photo is the one shown in the shop. Drag photos to reorder, then tap Save Changes.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 w-full max-w-5xl px-3">
                {/* Drag and drop for existing photos */}
                {currentPhotos.map((photo, index) => (
                    <div
                        key={photo.id}
                        draggable={true}
                        onDragStart={(e) => handlePhotoDragStart(e, photo)}
                        onDragEnd={handlePhotoDragEnd}
                        onDragOver={(e) => handlePhotoDragOver(e, index)}
                        onDragLeave={handlePhotoDragLeave}
                        onDrop={(e) => handlePhotoDrop(e, index)}
                        onTouchStart={(e) => handleTouchStart(e, photo)}
                        onTouchMove={(e) => handleTouchMove(e, index)}
                        onTouchEnd={(e) => handleTouchEnd(e, index)}
                        data-photo-id={photo.id}
                        className={`transition-all cursor-move relative bg-white border-2 border-black rounded-md p-2 ${
                            dragOverIndex === index && draggedPhoto?.id !== photo.id
                                ? 'scale-105 border-edcPurple-60 bg-edcPurple-10'
                                : draggedPhoto?.id === photo.id || touchedPhotoId === photo.id
                                ? 'opacity-40'
                                : ''
                        }`}
                    >
                        <span className="absolute top-3 left-3 z-10 bg-white border border-black rounded-full px-2 py-0.5 text-xs">
                            {index === 0 ? "Main" : `#${index + 1}`}
                        </span>
                        <img
                            src={photo.url}
                            id={photo.id}
                            className="rounded-md object-cover w-full aspect-[3/4] select-none"
                            draggable={false}
                            alt={photo.title || 'Product photo'}
                        />
                        <AppButton
                            color="rose"
                            fullWidth
                            className="mt-2"
                            onClick={() => onClickDelete(photo)}
                        >
                            Delete <IoTrashOutline size={18} />
                        </AppButton>
                    </div>
                ))}
            </div>

            {/* Drag and drop zone for new files*/}
            <div
                ref={dropZoneRef}
                onDragEnter={handleFileDragIn}
                onDragLeave={handleFileDragOut}
                onDragOver={stopDefaultPropagation}
                onDrop={handleFileDrop}
                onClick={handleFileSelect}
                className={`w-full max-w-[20rem] min-h-[12rem] mx-auto mt-6 mb-10 px-3 py-4 border-2 border-dashed rounded-lg flex flex-col justify-center items-center cursor-pointer transition-all ${isDragging ? 'border-edcPurple-60 bg-edcPurple-10' : 'border-gray-300'}`}
            >
                {background ? (
                    <img src={background} alt="New photo preview" className="w-20 aspect-[3/4] object-cover rounded-md mb-2" />
                ) : (
                    <IoIosCamera className="text-4xl mb-2 text-edcPurple-60" />
                )}
                <p className="text-center text-gray-600">
                    Drag & drop photos here<br />
                    or click to select
                </p>
                {files && <p className="text-center text-sm mt-2">{files.length} selected — tap Upload above</p>}
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={(e) => {
                        const fileList = e.target.files;
                        if (fileList) {
                            setFiles(Array.from(fileList));
                            if (fileList[0]) {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                    setBackground(reader.result as string);
                                };
                                reader.readAsDataURL(fileList[0]);
                            }
                        }
                    }}
                    className="hidden"
                />
            </div>

        </div>
    )
}