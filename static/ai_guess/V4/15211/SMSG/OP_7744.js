window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7744", {
  opcode: "OP_7744",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["FlightBack Speed", `${readF32(bytes, 0).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_FLIGHT_BACK_SPEED [7744 / 0x1E40] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});