window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_7695", {
  opcode: "OP_7695",
  guessedName: "SMSG_CANCEL_AUTO_REPEAT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Target GUID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "SMSG_CANCEL_AUTO_REPEAT [7695 / 0x1E0F] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
