window.WPP_AI_GUESS.register("V5", "17658", "SMSG", "OP_3976", {
  opcode: "OP_3976",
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
      title: "SMSG_CONTROL_UPDATE [3976 / 0x0F88] (V5 / Build 17658 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
