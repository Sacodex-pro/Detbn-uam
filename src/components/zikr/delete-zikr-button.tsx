"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle, Trash2 } from "lucide-react";

import {
    deleteZikrAction,
    type ZikrActionState,
} from "../../app/(dashboard)/zikr/actions";

const initialState: ZikrActionState = {};

function DeleteButton() {
    const { pending } = useFormStatus();

    return (
        <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
        >
            {pending ? (
                <LoaderCircle size={15} className="animate-spin" />
            ) : (
                <Trash2 size={15} />
            )}

            {pending ? "Suppression..." : "Supprimer"}
        </button>
    );
}

export function DeleteZikrButton({
    zikrId,
}: {
    zikrId: string;
}) {
    const [state, formAction] = useActionState(
        deleteZikrAction,
        initialState
    );

    return (
        <div className="mt-2">
            <form
                action={formAction}
                onSubmit={(event) => {
                    const confirmed = window.confirm(
                        "Voulez-vous vraiment supprimer ce Zikr et tous ses fichiers associés ?"
                    );

                    if (!confirmed) {
                        event.preventDefault();
                    }
                }}
            >
                <input
                    type="hidden"
                    name="zikrId"
                    value={zikrId}
                />

                <DeleteButton />
            </form>

            {state.error && (
                <p className="mt-2 text-xs text-red-600">
                    {state.error}
                </p>
            )}

            {state.success && (
                <p className="mt-2 text-xs text-emerald-700">
                    {state.success}
                </p>
            )}
        </div>
    );
}