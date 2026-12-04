import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// sem globals do vitest, o Testing Library não desmonta sozinho entre testes
afterEach(cleanup)
