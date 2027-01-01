window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_61053", {
  opcode: "OP_61053",
  guessedName: "CMSG_EQUIPMENT_SET_DELETE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Set ID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "CMSG_EQUIPMENT_SET_DELETE [61053 / 0xEE7D] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
