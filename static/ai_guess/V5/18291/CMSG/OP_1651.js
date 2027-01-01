window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_1651", {
  opcode: "OP_1651",
  guessedName: "CMSG_TURN_IN_PETITION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Petition GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_TURN_IN_PETITION [1651 / 0x0673] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
