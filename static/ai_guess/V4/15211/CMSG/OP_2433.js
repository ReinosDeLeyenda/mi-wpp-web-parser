window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_2433", {
  opcode: "OP_2433",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const castCount = bytes[off++];
    const spellId = readU32(bytes, off); off += 4;
    const castFlags = bytes[off++];
    const targetFlags = readU32(bytes, off); off += 4;
    const target = off < bytes.length ? readPackedGuid(bytes, off) : null;
    return {
      title: "CMSG_CAST_SPELL [2433 / 0x0981] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Cast Count", `${castCount}`],
        ["Spell ID", `${spellId}`],
        ["Cast Flags", `0x${castFlags.toString(16).toUpperCase()} (${castFlags})`],
        ["Target Flags", `0x${targetFlags.toString(16).toUpperCase()} (${targetFlags})`],
        ["Target GUID", target ? target.formatted : "Self / None"]
      ]
    };
  }
});