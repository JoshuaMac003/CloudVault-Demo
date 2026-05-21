let shuttingDown = false;

/** Mark process as draining (readiness probes should fail). */
export const setShuttingDown = () => {
  shuttingDown = true;
};

export const isShuttingDown = () => shuttingDown;
