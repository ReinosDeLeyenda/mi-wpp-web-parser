window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1776", {
  opcode: "OP_1776",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 20) return null;
  return [["Rate", `${readF32(bytes, 0).toFixed(3)}`], ["Counter", `${readU32(bytes, 4)}`], ["Position (X, Y, Z)", `${readF32(bytes, 8).toFixed(3)}, ${readF32(bytes, 12).toFixed(3)}, ${readF32(bytes, 16).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_SET_PITCH_RATE_ACK [1776 / 0x06F0] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});