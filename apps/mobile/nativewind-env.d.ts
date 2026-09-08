/// <reference types="nativewind/types" />

// TypeScript 6 rejects a side-effect import with no declaration (TS2882).
// global.css is consumed by the NativeWind Metro transform, not by TS.
declare module '*.css' {}
