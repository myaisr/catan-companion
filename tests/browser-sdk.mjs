import { registerHooks } from 'node:module'
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@firebase/database')
      return next(specifier, { ...context, conditions: ['browser', 'import'] })
    return next(specifier, context)
  },
})
