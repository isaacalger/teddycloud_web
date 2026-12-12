export interface WebVersionInfo {
    web_version?: string;
    web_gitSha?: string;
}

// Development builds ship web_version "DEVELOPMENT MODE" and an empty sha, so they are never flagged.
export const isWebVersionMismatch = (expected: string, actual: WebVersionInfo | undefined): boolean => {
    const expectedSha = expected.trim();
    if (!expectedSha || expectedSha === "unknown") return false;
    if (actual?.web_version?.trim() === "DEVELOPMENT MODE") return false;
    return (actual?.web_gitSha ?? "").trim() !== expectedSha;
};
