window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_23243", {
  opcode: "OP_23243",
  guessedName: "SMSG_CANCEL_AUTO_REPEAT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Target GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "SMSG_CANCEL_AUTO_REPEAT [23243 / 0x5ACB] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
