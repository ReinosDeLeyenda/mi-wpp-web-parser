window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_6678", {
  opcode: "OP_6678",
  guessedName: "CMSG_QUERY_REALM_NAME",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["VirtualRealmAddress", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_QUERY_REALM_NAME [6678 / 0x1A16] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
