window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11707", {
  opcode: "OP_11707",
  guessedName: "SMSG_LOOT_REMOVED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_LOOT_REMOVED [11707 / 0x2DBB] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
