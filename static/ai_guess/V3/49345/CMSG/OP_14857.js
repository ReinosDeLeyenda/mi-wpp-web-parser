window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14857", {
  opcode: "OP_14857",
  parse(bytes) {
    if (bytes.length < 40) return null;
    const { readU32, readF32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const mover = readSmartGuid(bytes, 0);
    if (!mover) return null;
    const o = mover.offset;
    return {
      title: "CMSG_MOVE_START_STRAFE_RIGHT [14857 / 0x3A09] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["MoverGUID", mover.formatted],
        ["MoveFlags", `0x${readU32(bytes, o).toString(16).toUpperCase()}`],
        ["Timestamp", `${readU32(bytes, o + 12)}`],
        ["Position (X, Y, Z)", `${readF32(bytes, o + 16).toFixed(3)}, ${readF32(bytes, o + 20).toFixed(3)}, ${readF32(bytes, o + 24).toFixed(3)}`],
        ["Orientation", `${readF32(bytes, o + 28).toFixed(4)}`]
      ]
    };
  }
});