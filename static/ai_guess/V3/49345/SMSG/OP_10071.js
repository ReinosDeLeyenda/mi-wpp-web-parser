window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10071", {
  opcode: "OP_10071",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g1 = readPackedGuid128(bytes, 0);
    if (!g1) return null;
    let off = g1.offset;
    let extra = null;
    if ("10071" !== "10076" && off + 4 <= bytes.length) { extra = readU32(bytes, off); off += 4; }
    const g2 = readPackedGuid128(bytes, off);
    const fields = [["Primary GUID", g1.formatted]];
    if (extra !== null) fields.push(["Spell / Event ID", `${extra}`]);
    if (g2) fields.push(["Target GUID", g2.formatted]);
    return { title: "SMSG_SPELL_TARGET_10071 (0x2757) (V3 / Build 49345)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});
