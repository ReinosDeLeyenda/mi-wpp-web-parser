window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14893", {
  opcode: "OP_14893",
  guessedName: "CMSG_MOVE_SET_SWIM_SPEED_ACK",
  parse(bytes) {
    if (bytes.length < 40) return null;
    const { readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const mover = readGuid128(bytes, 0);
    return {
      title: "CMSG_MOVE_SET_SWIM_SPEED_ACK [14893] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Player GUID", mover ? mover.formatted : "Unknown"],
        ["Coords (X, Y, Z, O)", `${readF32(bytes, 24).toFixed(3)}, ${readF32(bytes, 28).toFixed(3)}, ${readF32(bytes, 32).toFixed(3)} (O: ${readF32(bytes, 36).toFixed(3)})`]
      ]
    };
  }
});