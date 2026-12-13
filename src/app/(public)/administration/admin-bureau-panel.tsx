"use client";

import { useState, useActionState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    Clock3,
    FileCheck2,
    History,
    ShieldCheck,
    UserRound,
    XCircle,
} from "lucide-react";

import {
    approveBureauRequestAction,
    rejectBureauRequestAction,
    type AdminActionState,
} from "./actions";

export type AdminBureauRequest = {
    id: string;
    user_id: string;
    post: string;
    post_label: string | null;
    mandate_status: string;
    started_at: string | null;
    ended_at: string | null;
    status: string;
    reviewed_by: string | null;
    reviewed_at: string | null;
    rejection_reason: string | null;
    created_at: string;
    applicant: {
        id: string;
        first_name: string;
        last_name: string;
        avatar_url: string | null;
        institution: string | null;
        origin_city: string | null;
    } | null;
    reviewer: {
        id: string;
        first_name: string;
        last_name: string;
        avatar_url: string | null;
        institution: string | null;
        origin_city: string | null;
    } | null;
};

const POST_LABELS: Record<string, string> = {
    president: "Président/e",
    vice_president: "Vice-président/e",
    secretaire: "Secrétaire général",
    secretaire_adjoint: "Adjoint/e SG",
    tresorier: "Trésorier/e",
    tresorier_adjoint: "Adjoint/e du trésorier",
    pcs: "P. C. Sociale",
    pcs_adjoint: "Adjoint/e PCS",
    charge_organisation: "P. C. Organisation",
    organisation_adjoint_1: "Adjoint/e 1 Organisation",
    organisation_adjoint_2: "Adjoint/e 2 Organisation",
    charge_communication: "Chargé/e de la communication",
    charge_communication_adjoint: "Adjoint/e communication",
    commissaire_comptes: "Commissaire aux comptes",
    commissaire_comptes_adjoint: "Adjoint/e commissaire aux comptes",
    commission_culturelle: "P. C. Culturelle",
    commission_culturelle_adjoint: "Adjoint/e Culturelle",
    charge_relations_exterieures: "Chargé/e des relations extérieures",
    relations_exterieures_adjoint: "Adjoint/e relations extérieures",
    commission_pedagogique: "P. C. Pédagogique",
    commission_pedagogique_adjoint: "Adjoint/e Pédagogique",
    commission_feminine: "P. C. Féminine",
    commission_feminine_adjointe_1: "Adjointe 1 Féminine",
    commission_feminine_adjointe_2: "Adjointe 2 Féminine",
};

const INITIAL_STATE: AdminActionState = {
    status: "idle",
    message: "",
};

function formatDate(value: string | null) {
    if (!value) return "Non renseignée";

    return new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: value.includes("T") ? "short" : undefined,
        timeZone: "UTC",
    }).format(new Date(value));
}

function fullName(
    person: { first_name: string; last_name: string } | null,
) {
    if (!person) return "Profil indisponible";

    return (
        [person.first_name, person.last_name]
            .filter(Boolean)
            .join(" ") || "Membre"
    );
}

function Feedback({ state }: { state: AdminActionState }) {
    if (state.status === "idle" || !state.message) return null;

    const success = state.status === "success";

    return (
        <div
            role="status"
            className={`mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs font-medium ${success
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border border-red-200 bg-red-50 text-red-700"
                }`}
        >
            {success ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            ) : (
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
            )}
            <span>{state.message}</span>
        </div>
    );
}

function RequestCard({ request }: { request: AdminBureauRequest }) {
    const [approveState, approveAction, approving] = useActionState(
        approveBureauRequestAction,
        INITIAL_STATE,
    );

    const [rejectState, rejectAction, rejecting] = useActionState(
        rejectBureauRequestAction,
        INITIAL_STATE,
    );

    const [showRejectForm, setShowRejectForm] = useState(false);

    const pending = request.status === "en_attente";

    const statusLabel =
        request.status === "approuvee"
            ? "Approuvée"
            : request.status === "refusee"
                ? "Refusée"
                : "En attente";

    return (
        <article className="overflow-hidden rounded-2xl border border-[#E5EBE7] bg-white shadow-sm">
            <div className="h-1.5 bg-gradient-to-r from-[#064E3B] via-[#059669] to-[#D8B66A]" />

            <div className="p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E8F7EF] text-sm font-extrabold text-[#047857]">
                            {request.applicant?.avatar_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={request.applicant.avatar_url}
                                    alt={`Photo de ${fullName(request.applicant)}`}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <UserRound size={22} />
                            )}
                        </div>

                        <div className="min-w-0">
                            <h3 className="break-words font-extrabold text-[#064E3B]">
                                {fullName(request.applicant)}
                            </h3>

                            <p className="mt-1 text-xs text-[#64748B]">
                                Demande déposée le{" "}
                                {formatDate(request.created_at)}
                            </p>
                        </div>
                    </div>

                    <span
                        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${request.status === "approuvee"
                                ? "bg-emerald-50 text-emerald-700"
                                : request.status === "refusee"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-amber-50 text-amber-800"
                            }`}
                    >
                        {request.status === "approuvee" ? (
                            <CheckCircle2 size={14} />
                        ) : request.status === "refusee" ? (
                            <XCircle size={14} />
                        ) : (
                            <Clock3 size={14} />
                        )}
                        {statusLabel}
                    </span>
                </div>

                <div className="mt-5 grid gap-3 rounded-xl bg-[#F7FAF8] p-4 sm:grid-cols-2">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Poste demandé
                        </p>
                        <p className="mt-1 font-bold text-[#17211D]">
                            {request.post_label ||
                                POST_LABELS[request.post] ||
                                "Poste non identifié"}
                        </p>
                    </div>

                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Type de mandat
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#475569]">
                            {request.mandate_status === "actuel"
                                ? "Bureau actuel"
                                : "Ancien mandat"}
                        </p>
                    </div>

                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Établissement
                        </p>
                        <p className="mt-1 text-sm text-[#475569]">
                            {request.applicant?.institution || "Non renseigné"}
                        </p>
                    </div>

                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Ville d'origine
                        </p>
                        <p className="mt-1 text-sm text-[#475569]">
                            {request.applicant?.origin_city || "Non renseignée"}
                        </p>
                    </div>

                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Début souhaité
                        </p>
                        <p className="mt-1 text-sm text-[#475569]">
                            {formatDate(request.started_at)}
                        </p>
                    </div>

                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Fin souhaitée
                        </p>
                        <p className="mt-1 text-sm text-[#475569]">
                            {formatDate(request.ended_at)}
                        </p>
                    </div>
                </div>

                {request.status !== "en_attente" ? (
                    <div className="mt-4 rounded-xl border border-[#E5EBE7] p-4 text-sm">
                        <p className="font-bold text-[#064E3B]">
                            Décision enregistrée
                        </p>

                        <p className="mt-1 text-xs text-[#64748B]">
                            {request.reviewed_at
                                ? `Traitée le ${formatDate(request.reviewed_at)}`
                                : "Date de décision non renseignée"}
                            {request.reviewer
                                ? ` par ${fullName(request.reviewer)}`
                                : ""}
                        </p>

                        {request.status === "refusee" && (
                            <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                                <strong>Motif du refus : </strong>
                                {request.rejection_reason ||
                                    "Aucun motif enregistré."}
                            </p>
                        )}
                    </div>
                ) : null}

                {pending ? (
                    <div className="mt-5 border-t border-[#EEF2EF] pt-5">
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <form action={approveAction} className="flex-1">
                                <input
                                    type="hidden"
                                    name="request_id"
                                    value={request.id}
                                />

                                <button
                                    type="submit"
                                    disabled={approving || rejecting}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <CheckCircle2 size={17} />
                                    {approving
                                        ? "Approbation..."
                                        : "Approuver la demande"}
                                </button>

                                <Feedback state={approveState} />
                            </form>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowRejectForm((value) => !value)
                                }
                                disabled={approving || rejecting}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                            >
                                <XCircle size={17} />
                                {showRejectForm
                                    ? "Annuler le refus"
                                    : "Refuser"}
                            </button>
                        </div>

                        {showRejectForm ? (
                            <form
                                action={rejectAction}
                                className="mt-4 rounded-xl border border-red-100 bg-red-50/60 p-4"
                            >
                                <input
                                    type="hidden"
                                    name="request_id"
                                    value={request.id}
                                />

                                <label
                                    htmlFor={`reason-${request.id}`}
                                    className="block text-sm font-bold text-[#7F1D1D]"
                                >
                                    Motif obligatoire du refus
                                </label>

                                <textarea
                                    id={`reason-${request.id}`}
                                    name="reason"
                                    required
                                    minLength={3}
                                    maxLength={1000}
                                    rows={3}
                                    placeholder="Expliquez clairement la raison du refus..."
                                    className="mt-2 w-full resize-y rounded-xl border border-red-200 bg-white p-3 text-sm text-[#17211D] outline-none transition placeholder:text-[#A1A1AA] focus:border-red-400 focus:ring-2 focus:ring-red-100"
                                />

                                <button
                                    type="submit"
                                    disabled={rejecting || approving}
                                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                >
                                    <XCircle size={16} />
                                    {rejecting
                                        ? "Enregistrement..."
                                        : "Confirmer le refus"}
                                </button>

                                <Feedback state={rejectState} />
                            </form>
                        ) : (
                            <Feedback state={rejectState} />
                        )}
                    </div>
                ) : null}
            </div>
        </article>
    );
}

export function AdminBureauPanel({
    requests,
    loadError,
}: {
    requests: AdminBureauRequest[];
    loadError: string | null;
}) {
    const pendingRequests = requests.filter(
        (request) => request.status === "en_attente",
    );

    const processedRequests = requests.filter(
        (request) => request.status !== "en_attente",
    );

    return (
        <section
            id="gestion-bureau"
            className="scroll-mt-28 rounded-3xl border border-[#DCEFE5] bg-[#F0F8F3] p-4 sm:p-7"
        >
            <div className="flex flex-col gap-4 border-b border-[#D7E9DE] pb-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#DDF3E7] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#047857]">
                        <ShieldCheck size={14} />
                        Espace sécurisé
                    </span>

                    <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#064E3B] sm:text-3xl">
                        Gestion du bureau
                    </h2>

                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B]">
                        Examinez les candidatures, prenez une décision et
                        consultez l'historique des validations.
                    </p>
                </div>

                <div className="flex gap-2">
                    <div className="rounded-xl border border-[#DCEFE5] bg-white px-4 py-3">
                        <p className="text-xl font-extrabold text-[#B7791F]">
                            {pendingRequests.length}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
                            En attente
                        </p>
                    </div>

                    <div className="rounded-xl border border-[#DCEFE5] bg-white px-4 py-3">
                        <p className="text-xl font-extrabold text-[#047857]">
                            {processedRequests.length}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
                            Décisions
                        </p>
                    </div>
                </div>
            </div>

            {loadError ? (
                <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <p>{loadError}</p>
                </div>
            ) : null}

            <div className="pt-6">
                <div className="mb-5 flex items-center gap-2">
                    <FileCheck2 size={19} className="text-[#047857]" />
                    <h3 className="font-extrabold text-[#064E3B]">
                        Demandes à examiner
                    </h3>
                </div>

                {pendingRequests.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#C9DED2] bg-white px-5 py-10 text-center">
                        <CheckCircle2
                            className="mx-auto text-[#059669]"
                            size={28}
                        />

                        <p className="mt-3 font-bold text-[#064E3B]">
                            Aucune demande en attente
                        </p>

                        <p className="mt-1 text-sm text-[#64748B]">
                            Les nouvelles candidatures apparaîtront ici.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {pendingRequests.map((request) => (
                            <RequestCard
                                key={request.id}
                                request={request}
                            />
                        ))}
                    </div>
                )}
            </div>

            <div className="mt-8 border-t border-[#D7E9DE] pt-6">
                <div className="mb-5 flex items-center gap-2">
                    <History size={19} className="text-[#047857]" />
                    <h3 className="font-extrabold text-[#064E3B]">
                        Historique des décisions
                    </h3>
                </div>

                {processedRequests.length === 0 ? (
                    <p className="rounded-xl bg-white p-4 text-sm text-[#64748B]">
                        Aucune décision administrative n'a encore été
                        enregistrée.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {processedRequests.map((request) => (
                            <RequestCard
                                key={request.id}
                                request={request}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}