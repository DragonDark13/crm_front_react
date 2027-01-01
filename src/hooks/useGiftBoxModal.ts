import {useState} from "react";
import {useSnackbarMessage} from "../components/Provider/SnackbarMessageContext";
import {GiftSetPayload, IHandleAddNewGiftBox, ModalNames} from "../utils/types";
import {useGiftSet} from "../components/Provider/GiftSetContext";
import {useModalState} from "./useModalState";

type ModalState = Record<'addNewGiftBox', boolean>;

export const useGiftBoxModal = (
    modalNames: ModalNames[],
    fetchProductsFunc: () => void,
    fetchPackagingOptions: () => void
) => {
    const {modalState, open, close} = useModalState(modalNames);
    const {showSnackbarMessage} = useSnackbarMessage();
    const {createNewGiftSet} = useGiftSet();


    const handleAddNewGiftBox = async (giftBox: IHandleAddNewGiftBox) => {
        if (!giftBox.name.trim()) {
            showSnackbarMessage('Подарунковий набір повинен мати назву.', 'warning');
            return;
        }

        if (giftBox.selectedProducts.length === 0 && giftBox.selectedPackaging.length === 0) {
            showSnackbarMessage('Подарунковий набір має містити хоча б один товар або матеріал для пакування.', 'warning');
            return;
        }

        const payload: GiftSetPayload = {
            name: giftBox.name,
            description: giftBox.description,
            gift_selling_price: giftBox.price,
            items: [
                ...giftBox.selectedProducts.map(item => ({
                    item_id: item.item_id,
                    item_type: "product" as const,
                    quantity: item.quantity,
                })),
                ...giftBox.selectedPackaging.map(item => ({
                    item_id: item.item_id,
                    item_type: "packaging" as const,
                    quantity: item.quantity,
                })),
            ],
        };

        try {
            const created = await createNewGiftSet(payload);
            if (!created) return;

            close("addNewGiftBox");
            fetchProductsFunc();
            fetchPackagingOptions();
        } catch (error) {
            console.error('Error creating gift box:', error);
            showSnackbarMessage('Помилка створення набору', 'error');
        }
    };

    return {
        modalState,
        handleModalOpen: open,
        handleModalClose: close,
        handleAddNewGiftBox,
    };
};
