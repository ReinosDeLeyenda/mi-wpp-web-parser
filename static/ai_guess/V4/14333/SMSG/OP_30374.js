window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_30374", {
  opcode: "OP_30374",
  guessedName: "SMSG_EQUIPMENT_SET_ID",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Index", ${readI32(bytes, off)}]); off += 4;
    const pg_10 = readPackedGuid(bytes, off); if (!pg_10) return null;
    fields.push(["Set ID", pg_11.formatted]); off = pg_11.offset;
    return {
      title: "SMSG_EQUIPMENT_SET_ID [30374 / 0x76A6] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
