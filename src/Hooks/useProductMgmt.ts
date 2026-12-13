import { useEffect, useState } from 'react';
import { IProductInfo } from '../Interfaces/IProduct';
import { getPhotos, getProducts } from '../firebase/getFiles';
import { IGeneralPhoto } from '../Interfaces/IPhotos';
import { ICategory } from '../Interfaces/ICategory';
import { removeFiles } from '../firebase/removeFile';
import { removeProductDoc } from '../firebase/removeDoc';
import { getCategories } from '../firebase/getCategories';

export function useProductManagement() {

    const [isEditing, setIsEditing] = useState(false);
    const [productToEdit, setProductToEdit] = useState<IProductInfo | null>(null);
    const [allProducts, setAllProducts] = useState<IProductInfo[]>([]);
    const [isLoadingProducts, setIsLoadingProducts] = useState(true);
    const [allCategories, setAllCategories] = useState<ICategory[]>([]);
    const [cartProducts, setCartProducts] = useState<IProductInfo[]>(() => {
        const savedProducts = localStorage.getItem('cartProducts');
        return savedProducts ? JSON.parse(savedProducts) : [];
    });

    useEffect(() => {
        async function fetchCategories() {
            const categories = await getCategories();
            setAllCategories(categories);
        }
        fetchCategories();
    }, [])

    useEffect(() => {
        if (cartProducts.length > 0) {
            localStorage.setItem('cartProducts', JSON.stringify(cartProducts));
            localStorage.setItem('cartProducts', JSON.stringify(cartProducts));
        } else {
            localStorage.removeItem('cartProducts');
        }
    }, [cartProducts])

    useEffect(() => {
        async function fetchProducts() {
            try {
                const products = await getProducts();
                setAllProducts(products);
            } catch (error) {
                console.error("Error fetching products:", error);
            } finally {
                setIsLoadingProducts(false);
            }
        }
        fetchProducts();
    }, [])

    const handleEditProduct = async (product: IProductInfo) => {
        const productData = {
            title: product.title,
            sold: product.sold,
            description: product.description,
            price: product.price,
            size: product.size,
            dimensions: product.dimensions,
            photos: product.photos,
            id: product.id,
            series: product.series,
            stripePriceId: product.stripePriceId,
            stripeProductId: product.stripeProductId,
            hidden: product.hidden  
        };
        setIsEditing(() => {
            setProductToEdit(productData);
            return true;
        })
    };
    
    // Deletes only the photo's file; the caller updates the product doc first.
    const handleDeletePhoto = async (_product: IProductInfo, photo: IGeneralPhoto) => {
        return removeFiles({ urls: photo.url });
    };

    const handleDeleteProduct = async (product: IProductInfo) => {
        try {
            // First get all files associated with this product
            const photoIds = product.photos.map((p: IGeneralPhoto) => p.id);
            const photos = await getPhotos({ids: photoIds});
            const photoUrls = photos.map((p: IGeneralPhoto) => p.url);
            await removeFiles({urls: photoUrls});
            await removeProductDoc({ id: product.id });
            console.log("Product Deleted Successfully")
        } catch (error) {
            console.error(`Error during cleanup in handleDeleteProduct: ${error}`)
        }
    }


    return {
        isEditing, setIsEditing,
        productToEdit, setProductToEdit,
        cartProducts, setCartProducts,
        allCategories, setAllCategories,
        allProducts, setAllProducts,
        isLoadingProducts,
        handleEditProduct,
        handleDeletePhoto, handleDeleteProduct,
    };
}