window.WPP_AI_GUESS.register("V5", "16650", "SMSG", "OP_1268", {
  opcode: "OP_1268",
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
      title: "SMSG_CONTROL_UPDATE [1268 / 0x04F4] (V5 / Build 16650 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
