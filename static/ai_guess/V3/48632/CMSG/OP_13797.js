window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13797", {
  opcode: "OP_13797", guessedName: "CMSG_DB_QUERY_BULK",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const tableHash = readU32(bytes, 0);
    const ids = new Array();
    for (let off = 6; off + 4 <= bytes.length && ids.length < 12; off += 4) {
      ids.push(readU32(bytes, off));
    }
    return {
      title: "CMSG_DB_QUERY_BULK [13797 / 0x35E5] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Table Hash", `0x${tableHash.toString(16).toUpperCase().padStart(8, "0")}`], ["Requested IDs (Sample)", ids.join(", ")]]
    };
  }
});