window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9669", {
  opcode: "OP_9669",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    if (!g || g.offset + 4 > bytes.length) return null;
    const val = readU32(bytes, g.offset);
    return {
      title: "SMSG_CREATURE_EVENT_9669 (0x25C5) (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["GUID", g.formatted], ["Event / Timer (Uint32)", `${val}`]]
    };
  }
});
