window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9890", {
  opcode: "OP_9890",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    if (!g) return null;
    const fields = [["Unit GUID", g.formatted]];
    if (g.offset + 4 <= bytes.length) fields.push(["Value / State (Uint32)", `${readU32(bytes, g.offset)}`]);
    else if (g.offset + 2 <= bytes.length) fields.push(["Flags / State (Uint16)", `0x${readU16(bytes, g.offset).toString(16).toUpperCase()}`]);
    return { title: "SMSG_AI_REACTION_9890 (0x26A2) (V3 / Build 49345)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});
