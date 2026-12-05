module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2017,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint', 'boundaries'],
  settings: {
    'import/resolver': {
      typescript: {
        alwaysTryTypes: true,
        project: ['./tsconfig.json', './tsconfig.core.json'],
      },
    },
    'boundaries/include': ['assets/scripts/**/*.ts', 'tests/**/*.ts'],
    'boundaries/elements': [
      { type: 'common', pattern: 'assets/scripts/common/**' },
      { type: 'domain', pattern: 'assets/scripts/domain/**' },
      { type: 'application', pattern: 'assets/scripts/application/**' },
      { type: 'infrastructure', pattern: 'assets/scripts/infrastructure/**' },
      { type: 'composition', pattern: 'assets/scripts/presentation/bootstrap/**' },
      { type: 'presentation', pattern: 'assets/scripts/presentation/**' },
      { type: 'tests', pattern: 'tests/**' },
    ],
  },
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-non-null-assertion': 'error',
    '@typescript-eslint/explicit-member-accessibility': [
      'error',
      {
        accessibility: 'explicit',
        overrides: { constructors: 'no-public' },
      },
    ],
    'boundaries/element-types': [
      'error',
      {
        default: 'disallow',
        rules: [
          { from: 'common', allow: ['common'] },
          { from: 'domain', allow: ['common', 'domain'] },
          { from: 'application', allow: ['common', 'domain', 'application'] },
          { from: 'infrastructure', allow: ['common', 'domain', 'application', 'infrastructure'] },
          {
            from: 'composition',
            allow: ['common', 'domain', 'application', 'infrastructure', 'presentation'],
          },
          { from: 'presentation', allow: ['common', 'application', 'presentation'] },
          { from: 'tests', allow: ['common', 'domain', 'application', 'infrastructure', 'tests'] },
        ],
      },
    ],
  },
  overrides: [
    {
      files: [
        'assets/scripts/common/**/*.ts',
        'assets/scripts/domain/**/*.ts',
        'assets/scripts/application/**/*.ts',
        'assets/scripts/infrastructure/**/*.ts',
      ],
      rules: {
        'no-restricted-globals': ['error', 'cc', 'window', 'document'],
      },
    },
    {
      files: [
        'assets/scripts/common/**/*.ts',
        'assets/scripts/domain/**/*.ts',
        'assets/scripts/application/**/*.ts',
      ],
      rules: {
        'no-restricted-properties': [
          'error',
          {
            object: 'Math',
            property: 'random',
            message: 'Use injected IRandom instead of Math.random() for deterministic testing.',
          },
        ],
      },
    },
    {
      files: ['assets/scripts/presentation/**/*.ts'],
      rules: {
        'no-restricted-properties': [
          'error',
          {
            object: 'cc',
            property: 'PhysicsManager',
            message: 'Physics components are disabled in this project.',
          },
          {
            object: 'cc',
            property: 'RigidBody',
            message: 'Physics components are disabled in this project.',
          },
          {
            object: 'cc',
            property: 'PhysicsBoxCollider',
            message: 'Physics components are disabled in this project.',
          },
        ],
      },
    },
  ],
};
