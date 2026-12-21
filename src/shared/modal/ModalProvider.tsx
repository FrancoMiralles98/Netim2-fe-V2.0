import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { ModalContext } from "./context/modal.context";
import type { ModalContextValue, ModalState } from "./types/modal.types";
import type { ActionModalProps } from "./types/modals/actionModalProps";
import { ActionModal } from "./components/ActionModal";
import type { NotificationModalProps } from "./types/modals/notificationModalProps";
import { NotificationModal } from "./components/NotificationModal";
import { LoadingModal } from "./components/LoadingModal";
import type { FeedBackModalProps } from "./types/modals/feedbackModalProps";
import { FeedBackModal } from "./components/FeedBackModal";
import { ErrorModal } from "./components/ErrorModal";
import { ApiError } from "../../api/errors/api-error";
import { useNavigate } from "react-router";
import { createPortal } from "react-dom";

export const ModalProvider = ({ children }: { children: ReactNode }) => {
    const [modalState, setModalState] = useState<ModalState>({ type: 'none', });

    const actionRef = useRef<(() => void | Promise<void>) | null>(null)

    const navigate = useNavigate()

    const closeModal = useCallback(() => {
        setModalState({ type: 'none' });
        actionRef.current = null;
    }, []);

    const showActionModal = useCallback((props: ActionModalProps) => {
        actionRef.current = props.onAccept
        setModalState({
            type: 'action',
            cancelText: props.cancelText ?? 'Cancelar',
            confirmText: props.acceptText ?? 'Aceptar',
            title: props.title,
            sub_title: props.subTitle,
            tutorialTarget: props.tutorialTarget,
        })
    }, []);

    const showNotificationModal = useCallback((props: NotificationModalProps) => {
        actionRef.current = props.onClickButton ?? null
        setModalState({
            type: 'notification',
            title: props.title,
            confirmText: props.acceptMessage ?? 'Ok'
        })
    }, []);

    const showFeedBackModal = useCallback((props: FeedBackModalProps) => {
        actionRef.current = props.onAccept ?? null
        setModalState({
            type: 'feedback',
            messages: props.messages,
            title: props.title
        })
    }, []);

    const showErrorModal = useCallback((error: ApiError | unknown,forceRedirect?: boolean) => {
        if (error instanceof ApiError) {
      
            const shouldRedirect = error.status === 0 || error.status >= 500 || forceRedirect

            actionRef.current = shouldRedirect
                ? () => {
                    closeModal()
                    navigate('/', { replace: true })
                }
                : closeModal

            setModalState({
                type: 'error',
                title: error.message,
                messages: error.messages,
            })
        } else {
            setModalState({
                type: 'error',
                title: 'Ah ocurrido un error no esperado.',
                messages: ['Intente nuevamente más tarde.'],
            })
        }
    }, [closeModal, navigate]);

    const handleAcceptAction = async () => {
        const currentType = modalState.type;
        const action = actionRef.current;
        actionRef.current = null;
        try {
            await action?.()
            setModalState(current => current.type === currentType ? { type: 'none' } : current)
        } catch {
            closeModal();
            showNotificationModal({
                title: 'Hubo un error',
                onClickButton: closeModal,
            })
        }
    }

    const showLoadingModal = useCallback((message?: string) => {
        const title = message ?? 'Cargando...';
        setModalState(current =>
            current.type === 'loading' && current.title === title
                ? current
                : { type: 'loading', title }
        );
    }, []);

    const closeLoadingModal = useCallback(() => {
        setModalState(current =>
            current.type === 'loading' ? { type: 'none' } : current
        );
    }, []);

    const modalContextValue = useMemo<ModalContextValue>(() => ({
        closeModal,
        showNotificationModal,
        showActionModal,
        showLoadingModal,
        closeLoadingModal,
        showFeedBackModal,
        showErrorModal
    }), [
        closeModal,
        showNotificationModal,
        showActionModal,
        showLoadingModal,
        closeLoadingModal,
        showFeedBackModal,
        showErrorModal
    ]);


    return (
        <ModalContext value={modalContextValue}>
            {children}
            {modalState.type !== 'none' && createPortal(<>
            {modalState.type === 'action' && (
                <ActionModal
                    title={modalState.title!}
                    subTitle={modalState.sub_title!}
                    onAccept={handleAcceptAction}
                    onCancel={closeModal}
                    acceptText={modalState.confirmText!}
                    tutorialTarget={modalState.tutorialTarget}
                    cancelText={modalState.cancelText!}
                />
            )}

            {modalState.type === 'error' && (
                <ErrorModal
                    status={0} //se pone 0 para que no salte el ts, y porque en modal no usa este valor
                    message={modalState.title!}
                    errors={modalState.messages!}
                    onAccept={handleAcceptAction}
                />
            )}

            {modalState.type === 'feedback' && (
                <FeedBackModal
                    messages={modalState.messages!}
                    onAccept={handleAcceptAction}
                    title={modalState.title!}
                />
            )}

            {modalState.type === 'notification' && (
                <NotificationModal
                    onClickButton={handleAcceptAction}
                    title={modalState.title!}
                    acceptMessage={modalState.confirmText}
                />
            )}

            {modalState.type === 'loading' && (
                <LoadingModal
                    message={modalState.title!}
                />
            )}
            </>, document.querySelector("dialog[open]") ?? document.body)}
        </ModalContext>
    )
}
