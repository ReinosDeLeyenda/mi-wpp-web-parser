window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10076", {
  opcode: "OP_10076",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g1 = readPackedGuid128(bytes, 0);
    if (!g1) return null;
    let off = g1.offset;
    let extra = null;
    if ("10076" !== "10076" && off + 4 <= bytes.length) { extra = readU32(bytes, off); off += 4; }
    const g2 = readPackedGuid128(bytes, off);
    const fields = [["Primary GUID", g1.formatted]];
    if (extra !== null) fields.push(["Spell / Event ID", `${extra}`]);
    if (g2) fields.push(["Target GUID", g2.formatted]);
    return { title: "SMSG_SET_TARGET_10076 (0x275C) (V3 / Build 49345)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});
