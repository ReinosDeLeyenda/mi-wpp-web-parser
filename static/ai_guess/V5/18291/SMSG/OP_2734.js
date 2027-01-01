window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_2734", {
  opcode: "OP_2734",
  guessedName: "SMSG_UPDATE_ACCOUNT_DATA",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_UPDATE_ACCOUNT_DATA [2734 / 0x0AAE] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
