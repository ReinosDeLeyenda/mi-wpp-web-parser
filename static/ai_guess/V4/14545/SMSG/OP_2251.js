window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_2251", {
  opcode: "OP_2251",
  guessedName: "SMSG_CONTROL_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["GUID", pg_9.formatted]); off = pg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["AllowMove", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_CONTROL_UPDATE [2251 / 0x08CB] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
