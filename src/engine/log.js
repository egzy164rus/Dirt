// Tiny logging facade — keeps console noise consistent.
const PREFIX = '[DirtTown]';
export const log = {
  info: (...a) => console.log(PREFIX, ...a),
  warn: (...a) => console.warn(PREFIX, ...a),
  error: (...a) => console.error(PREFIX, ...a),
};
