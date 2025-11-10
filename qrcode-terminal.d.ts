// qrcode-terminal.d.ts
declare module 'qrcode-terminal' {
    export function generate(qrCode: string, options?: { small?: boolean }): void;
}