window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_39022", {
  opcode: "OP_39022",
  guessedName: "SMSG_CANCEL_AUTO_REPEAT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Target GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "SMSG_CANCEL_AUTO_REPEAT [39022 / 0x986E] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
