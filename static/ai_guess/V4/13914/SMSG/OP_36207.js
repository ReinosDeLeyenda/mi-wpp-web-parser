window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_36207", {
  opcode: "OP_36207",
  guessedName: "SMSG_DUEL_REQUESTED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Flag GUID", fg_9.formatted]); off = fg_9.offset;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["Opponent GUID", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "SMSG_DUEL_REQUESTED [36207 / 0x8D6F] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
