import { createContext, useContext, ReactNode } from 'react';
import { useProductManagement } from '../Hooks/useProductMgmt';

import { IProductInfo } from '../Interfaces/IProduct';
import { IGeneralPhoto } from '../Interfaces/IPhotos';
import { ICategory } from '../Interfaces/ICategory';

interface ProductManagementContextType {
    isEditing: boolean;
    setIsEditing: (isEditing: boolean) => void;
    productToEdit: IProductInfo | null;
    setProductToEdit: (product: IProductInfo | null) => void;
    cartProducts: IProductInfo[];
    setCartProducts: (products: IProductInfo[]) => void;
    handleEditProduct: (product: IProductInfo) => void;
    handleDeletePhoto: (product: IProductInfo, photo: IGeneralPhoto) => Promise<boolean>;
    allProducts: IProductInfo[];
    setAllProducts: (products: IProductInfo[]) => void;
    isLoadingProducts: boolean;
    allCategories: ICategory[];
    setAllCategories: (categories: ICategory[]) => void;
    handleDeleteProduct: (product: IProductInfo) => void;
}

const defaultValue: ProductManagementContextType = {
    isEditing: false,
    setIsEditing: () => {},
    productToEdit: null,
    setProductToEdit: () => {},
    cartProducts: [], setCartProducts: () => {},
    handleEditProduct: () => {},
    handleDeletePhoto: async () => {return false},
    allProducts: [],
    setAllProducts: () => {},
    isLoadingProducts: true,
    allCategories: [],
    setAllCategories: () => {},
    handleDeleteProduct: () => {},
};

const ProductManagementContext = createContext<ProductManagementContextType>(defaultValue);

export function ProductManagementProvider({ children }: { children: ReactNode }) {
    const productManagement = useProductManagement();
    return (
        <ProductManagementContext.Provider value={productManagement}>
            {children}
        </ProductManagementContext.Provider>
    );
}

/* eslint-disable react-refresh/only-export-components */
export function useProductManagementContext() {
    return useContext(ProductManagementContext);
}