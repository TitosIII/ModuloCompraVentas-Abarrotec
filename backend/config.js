const sqlurl = process.env.MYSQLURL ||"mysql://root:n0m3l0@localhost:3306/Abarrotec";

export const PORT = process.env.PORT || 3000;
export const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'n0m3l0',
  database: 'Abarrotec',
  allowPublicKeyRetrieval: true,
  dateStrings: true 
};