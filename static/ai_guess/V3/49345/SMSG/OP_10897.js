window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10897", {
  opcode: "OP_10897",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const count = readU32(bytes, 0);
    const firstGuid = readGuid128(bytes, 4);
    const firstThreat = (firstGuid && firstGuid.offset + 4 <= bytes.length) ? readU32(bytes, firstGuid.offset) : 0;
    return {
      title: "SMSG_THREAT_UPDATE [10897 / 0x2A91] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Threat Entries Count", `${count}`],
        ["First Unit GUID", firstGuid ? firstGuid.formatted : "None"],
        ["First Threat Value", `${firstThreat}`]
      ]
    };
  }
});