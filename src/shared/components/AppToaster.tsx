import { Check, CircleAlert, Info, LoaderCircle, X } from 'lucide-react';
import { Toaster } from 'sonner';

/** Confirmações breves e discretas em pílula flutuante; erros acionáveis permanecem junto ao formulário. */
export function AppToaster() {
  return (
    <Toaster
      className="admin-theme"
      theme="light"
      position="top-center"
      offset={{ top: 'calc(20px + env(safe-area-inset-top, 0px))' }}
      mobileOffset={{ top: 'calc(16px + env(safe-area-inset-top, 0px))', left: 20, right: 20 }}
      duration={2200}
      visibleToasts={2}
      swipeDirections={['top', 'left', 'right']}
      closeButton
      containerAriaLabel="Notificações"
      icons={{
        success: (
          <span className="grid size-7 place-items-center rounded-full bg-selection text-primary">
            <Check size={15} strokeWidth={2.75} />
          </span>
        ),
        error: (
          <span className="grid size-7 place-items-center rounded-full bg-danger/12 text-danger">
            <CircleAlert size={16} />
          </span>
        ),
        info: (
          <span className="grid size-7 place-items-center rounded-full bg-selection text-primary">
            <Info size={15} />
          </span>
        ),
        warning: (
          <span className="grid size-7 place-items-center rounded-full bg-accent/45 text-accent-ink">
            <CircleAlert size={16} />
          </span>
        ),
        loading: (
          <span className="grid size-7 place-items-center rounded-full bg-selection text-primary">
            <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" />
          </span>
        ),
        close: <X size={14} />,
      }}
      toastOptions={{
        closeButtonAriaLabel: 'Fechar notificação',
        unstyled: true,
        classNames: {
          toast:
            'flex min-h-12 w-full items-center gap-3 rounded-2xl border border-line/90 bg-surface/95 py-2.5 pl-3 pr-10 text-ink shadow-[0_14px_34px_-10px_rgb(22_59_49/0.24)] backdrop-blur-md',
          title: 'text-[13.5px] font-semibold leading-snug text-ink',
          description: 'mt-0.5 text-xs leading-snug text-muted',
          content: 'min-w-0 flex-1 break-words',
          icon: 'shrink-0',
          closeButton:
            '!absolute !left-auto !right-2 !top-1/2 !m-0 !grid !size-7 !translate-x-0 !-translate-y-1/2 !place-items-center !rounded-full !border-0 !bg-transparent !text-muted transition-colors hover:!bg-selection hover:!text-ink focus-visible:!outline-2 focus-visible:!outline-focus',
        },
      }}
    />
  );
}
