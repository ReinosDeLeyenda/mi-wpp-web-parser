window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2681", {
  opcode: "OP_2681",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Position (X, Y, Z)", `${readF32(bytes, 0).toFixed(3)}, ${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 8).toFixed(3)}`], ["Orientation", `${readF32(bytes, 12).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_TELEPORT [2681 / 0x0A79] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});