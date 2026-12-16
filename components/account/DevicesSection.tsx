"use client";

import { useEffect, useState } from "react";
import { acceptanceBtn, baseBtn } from "@/components/ui";
import {
    fetchSyncDevices,
    registerSyncDevice,
    revokeSyncDevice,
} from "@/lib/sync";
import type { SyncDevice } from "@/lib/sync-protocol";
import { getErrorMessage } from "./utils";

interface DevicesSectionProps {
    userEmail: string;
    onStatus: (message: string) => void;
}

function formatDeviceDate(value: string) {
    return new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

async function loadCurrentDevice() {
    let devices = await fetchSyncDevices();
    const currentDevice = devices.find((device) => device.isCurrent);
    if (!currentDevice || currentDevice.revokedAt === null) {
        await registerSyncDevice();
        devices = await fetchSyncDevices();
    }
    return devices;
}

export function DevicesSection({ userEmail, onStatus }: DevicesSectionProps) {
    const [devices, setDevices] = useState<SyncDevice[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [confirmingRevokeId, setConfirmingRevokeId] = useState<string | null>(null);
    const [revokingDeviceId, setRevokingDeviceId] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        setIsLoading(true);
        setErrorMessage(null);
        void loadCurrentDevice().then((loadedDevices) => {
            if (isMounted) setDevices(loadedDevices);
        }).catch((error: unknown) => {
            if (isMounted) setErrorMessage(getErrorMessage(error, "Could not load synced devices."));
        }).finally(() => {
            if (isMounted) setIsLoading(false);
        });

        return () => {
            isMounted = false;
        };
    }, [userEmail]);

    async function refreshDevices() {
        setIsLoading(true);
        setErrorMessage(null);
        try {
            setDevices(await fetchSyncDevices());
        } catch (error) {
            setErrorMessage(getErrorMessage(error, "Could not refresh synced devices."));
        } finally {
            setIsLoading(false);
        }
    }

    async function revokeDevice(device: SyncDevice) {
        setRevokingDeviceId(device.sessionId);
        setErrorMessage(null);
        try {
            await revokeSyncDevice(device.sessionId);
            setDevices(await fetchSyncDevices());
            setConfirmingRevokeId(null);
            onStatus(`Sync access revoked for ${device.deviceName}. Its local workouts were not deleted.`);
        } catch (error) {
            setErrorMessage(getErrorMessage(error, "Could not revoke this device's sync access."));
        } finally {
            setRevokingDeviceId(null);
        }
    }

    return (
        <div className="space-y-3 border-t border-mono-500/30 pt-3">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Device sessions</h3>
                <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => void refreshDevices()}
                    className={`${baseBtn} min-h-8 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50`}
                >
                    {isLoading ? "Refreshing…" : "Refresh"}
                </button>
            </div>
            <p className="text-xs text-mono-300">
                Each sign-in session appears separately. Revoking blocks its sync but does not sign it out or delete local workouts. Sign out and back in to restore sync on this device.
            </p>
            {errorMessage && <p role="alert" className="text-sm text-blush-300">{errorMessage}</p>}
            {isLoading && devices.length === 0 ? (
                <p role="status" className="text-sm text-mono-300">Loading devices…</p>
            ) : devices.length === 0 ? (
                <p className="text-sm text-mono-300">No devices are registered for sync.</p>
            ) : (
                <ul className="space-y-2">
                    {devices.map((device) => {
                        const isCurrentDevice = device.isCurrent;
                        const isRevoked = device.revokedAt !== null;
                        return (
                            <li key={device.sessionId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-mono-500/30 p-3">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">
                                        {isCurrentDevice ? "This device" : device.deviceName}
                                        <span className="ml-1 text-xs text-mono-400">· {device.sessionId.slice(0, 8)}</span>
                                    </p>
                                    <p className="text-xs text-mono-400">
                                        {isRevoked
                                            ? `Revoked ${device.revokedAt ? formatDeviceDate(device.revokedAt) : ""}`
                                            : `Last seen ${formatDeviceDate(device.lastSeenAt)}`}
                                    </p>
                                </div>
                                {isRevoked ? (
                                    <span className="text-xs text-mono-400">Revoked</span>
                                ) : confirmingRevokeId === device.sessionId ? (
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            disabled={revokingDeviceId !== null}
                                            onClick={() => void revokeDevice(device)}
                                            className={`${acceptanceBtn} min-h-9 disabled:cursor-not-allowed disabled:opacity-50`}
                                        >
                                            {revokingDeviceId === device.sessionId ? "Revoking…" : "Confirm revoke"}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={revokingDeviceId !== null}
                                            onClick={() => setConfirmingRevokeId(null)}
                                            className={`${baseBtn} min-h-9 disabled:cursor-not-allowed disabled:opacity-50`}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={revokingDeviceId !== null}
                                        onClick={() => setConfirmingRevokeId(device.sessionId)}
                                        className={`${baseBtn} min-h-9 disabled:cursor-not-allowed disabled:opacity-50`}
                                    >
                                        Revoke sync
                                    </button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
