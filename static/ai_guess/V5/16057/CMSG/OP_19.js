window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_19", {
  opcode: "OP_19",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Counter", `${readU32(bytes, 0)}`], ["Position (X, Y, Z)", `${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 8).toFixed(3)}, ${readF32(bytes, 12).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_FORCE_FLIGHT_SPEED_CHANGE_ACK [19 / 0x0013] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});