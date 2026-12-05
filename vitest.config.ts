import {defineConfig} from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({
 plugins:[react()],
 test:{
  include:['tests/unit/**/*.test.ts','tests/integration/**/*.test.tsx','tests/integration/**/*.test.ts'],
  environment:'node',
  restoreMocks:true,
  clearMocks:true,
  coverage:{provider:'v8',reportsDirectory:'coverage',reporter:['text','html','json-summary'],
   include:['src/**/*.{ts,tsx,js}'],exclude:['**/*.d.ts','src/main.tsx']}
 }
});
