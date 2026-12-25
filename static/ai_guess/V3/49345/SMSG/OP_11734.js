window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11734", {
  opcode: "OP_11734",
  parse(bytes) {
    if (bytes.length < 48) return null;
    const { readF32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const mover = readSmartGuid(bytes, 0);
    return {
      title: "SMSG_MOVE_UPDATE_FLIGHT_SPEED [11734 / 0x2DD6] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["MoverGUID", mover ? mover.formatted : "Unknown"],
        ["Flight Speed", `${readF32(bytes, bytes.length - 4).toFixed(2)}`]
      ]
    };
  }
});