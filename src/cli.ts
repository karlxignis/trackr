export const loadSandboxMode = (): boolean => {
    const [mode, ...extraArgs] = process.argv.slice(2);
    if (extraArgs.length > 0 || (mode !== undefined && mode !== 'sandbox')) {
        throw new Error('Usage: npm start or npm run sandbox');
    }

    const sandbox = mode === 'sandbox';
    if (sandbox) {
        console.log('Sandbox mode enabled. Running detection only.');
    }

    return sandbox;
};
