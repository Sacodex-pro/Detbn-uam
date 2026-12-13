"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Trash2, LoaderCircle } from "lucide-react";

import {
    deleteDarsAction,
    type DeleteDarsState,
} from "@/app/(dashboard)/apprentissage/actions";

const initialState: DeleteDarsState = {};

function DeleteButton() {
    const { pending } = useFormStatus();

    return (
        <button
            type="submit"
            disabled={pending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-bold text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
            {pending ? (
                <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Suppression en cours...
                </>
            ) : (
                <>
                    <Trash2 size={17} />
                    Supprimer ce Dars
                </>
            )}
        </button>
    );
}

export function DeleteDarsButton({
    darsId,
}: {
    darsId: string;
}) {
    const [state, formAction] = useActionState(
        deleteDarsAction,
        initialState
    );

    return (
        <div className="mt-3">
            <form
                action={formAction}
                onSubmit={(event) => {
                    const confirmed = window.confirm(
                        "Attention ! Cette action est définitive.\n\nVoulez-vous vraiment supprimer ce Dars ainsi que toutes ses photos, ses audios et ses documents ?"
                    );

                    if (!confirmed) {
                        event.preventDefault();
                    }
                }}
            >
                <input
                    type="hidden"
                    name="darsId"
                    value={darsId}
                />

                <DeleteButton />
            </form>

            {state.error && (
                <p
                    role="alert"
                    className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700"
                >
                    {state.error}
                </p>
            )}

            {state.success && (
                <p
                    role="status"
                    className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
                >
                    {state.success}
                </p>
            )}
        </div>
    );
}