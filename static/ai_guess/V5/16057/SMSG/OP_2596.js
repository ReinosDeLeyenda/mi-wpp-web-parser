window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2596", {
  opcode: "OP_2596",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Speed", `${readF32(bytes, 4).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_FLIGHT_BACK_SPEED [2596 / 0x0A24] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});