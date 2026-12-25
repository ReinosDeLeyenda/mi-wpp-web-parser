window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11328", {
  opcode: "OP_11328",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const g1 = readPackedGuid128(bytes, off); if (!g1) return null; off = g1.offset;
    const g2 = readPackedGuid128(bytes, off); if (!g2) return null; off = g2.offset;
    const val1 = off + 4 <= bytes.length ? readU32(bytes, off) : 0; off += 4;
    const val2 = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_AURA_POINTS_DEPLETED [11328] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Primary GUID", g1.formatted],
        ["Secondary GUID", g2.formatted],
        ["Value 1 (Uint32)", `${val1} (0x${val1.toString(16).toUpperCase()})`],
        ["Value 2 (Uint32)", `${val2} (0x${val2.toString(16).toUpperCase()})`]
      ]
    };
  }
});